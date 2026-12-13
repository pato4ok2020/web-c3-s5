import argparse
import os
import re
import sys
from pathlib import Path
from typing import Dict, List, Set

JS_EXTENSIONS = {".ts", ".js", ".mjs", ".cjs", ".mts", ".cts", ".prisma", ".scss", ".sass", ".less", ".proto"}
JSX_EXTENSIONS = {".tsx", ".jsx"}
CSS_EXTENSIONS = {".css"}
HTML_EXTENSIONS = {".html", ".htm", ".xml", ".svg"}
SQL_EXTENSIONS = {".sql"}
HASH_EXTENSIONS = {".py", ".sh", ".bash", ".zsh", ".yml", ".yaml", ".toml", ".graphql", ".gql"}

DEFAULT_EXTENSIONS = (
    JS_EXTENSIONS
    | JSX_EXTENSIONS
    | CSS_EXTENSIONS
    | HTML_EXTENSIONS
    | SQL_EXTENSIONS
    | HASH_EXTENSIONS
)

DEFAULT_EXCLUDE_DIRS = {
    ".git", "node_modules", "dist", "build", "coverage",
    ".vite", ".next", ".turbo", ".nx", ".swc", ".parcel-cache",
    "storybook-static", ".idea", ".vscode", ".vs",
    "tmp", "temp", "logs", ".cache", "out", ".jest",
    ".venv", "venv", "__pycache__",
}

DEFAULT_EXCLUDE_FILES = {
    "package-lock.json", "yarn.lock", "pnpm-lock.yaml", "bun.lockb", "bun.lock",
}

REGEX_PREV_TOKENS = {
    "(", "[", "{", "}", ",", ";", ":", "=", "!", "?", "&", "|", "~", "^",
    "+", "-", "*", "/", "%", "<", ">",
    "return", "throw", "case", "default", "typeof", "void", "delete",
    "in", "instanceof", "new", "await", "yield", "else", "do",
}


def parse_arguments() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Удаляет комментарии из исходного кода проекта."
    )
    parser.add_argument("--root", "-r", default=".", help="Корень проекта (по умолчанию текущая папка)")
    parser.add_argument("--extensions", "-e", help="Заменить набор расширений (через запятую): .ts,.tsx,.css")
    parser.add_argument("--exclude-dirs", "-x", help="Доп. папки для исключения (через запятую)")
    parser.add_argument("--dry-run", "-d", action="store_true", help="Показать изменения без перезаписи файлов")
    parser.add_argument("--include-generated", action="store_true", help="Обрабатывать также *.d.ts файлы")
    return parser.parse_args()


def parse_comma_separated(raw_value: str) -> Set[str]:
    return {item.strip() for item in raw_value.split(",") if item.strip()}


def normalize_extensions(raw_extensions: str) -> Set[str]:
    normalized = set()
    for ext in parse_comma_separated(raw_extensions):
        lowered = ext.lower()
        normalized.add(lowered if lowered.startswith(".") else f".{lowered}")
    return normalized


def is_at_line_start(buf: List[str]) -> bool:
    for ch in reversed(buf):
        if ch == "\n":
            return True
        if ch not in (" ", "\t"):
            return False
    return True


def trim_trailing_horiz_ws(buf: List[str]) -> None:
    while buf and buf[-1] in (" ", "\t"):
        buf.pop()


def is_eol_ahead(text: str, pos: int) -> int | None:
    n = len(text)
    j = pos
    while j < n and text[j] in (" ", "\t"):
        j += 1
    if j == n:
        return j
    if text[j] == "\n":
        return j + 1
    if text[j:j + 2] == "\r\n":
        return j + 2
    return None


def is_ident_char(ch: str) -> bool:
    return ch.isalnum() or ch in ("_", "$")


def finalize_comment_removal(out: List[str], text: str, comment_end: int) -> int:
    eol_pos = is_eol_ahead(text, comment_end)
    if is_at_line_start(out) and eol_pos is not None:
        trim_trailing_horiz_ws(out)
        return eol_pos
    if eol_pos is not None:
        trim_trailing_horiz_ws(out)
        while comment_end < len(text) and text[comment_end] in (" ", "\t"):
            comment_end += 1
        return comment_end
    if out and comment_end < len(text) and is_ident_char(out[-1]) and is_ident_char(text[comment_end]):
        out.append(" ")
    return comment_end


def scan_quoted(text: str, start: int, quote: str) -> int:
    n = len(text)
    i = start + 1
    while i < n:
        ch = text[i]
        if ch == "\\":
            i += 2
            continue
        if ch == quote:
            return i + 1
        if ch == "\n":
            return i
        i += 1
    return n


def scan_regex(text: str, start: int) -> int:
    n = len(text)
    i = start + 1
    in_class = False
    while i < n:
        ch = text[i]
        if ch == "\\":
            i += 2
            continue
        if ch == "[":
            in_class = True
        elif ch == "]" and in_class:
            in_class = False
        elif ch == "/" and not in_class:
            i += 1
            while i < n and text[i].isalpha():
                i += 1
            return i
        elif ch == "\n":
            return start + 1
        i += 1
    return n


def match_jsx_comment(text: str, start: int) -> int | None:
    n = len(text)
    j = start + 1
    while j < n and text[j] in (" ", "\t", "\r", "\n"):
        j += 1
    if text[j:j + 2] != "/*":
        return None
    end_comment = text.find("*/", j + 2)
    if end_comment == -1:
        return None
    k = end_comment + 2
    while k < n and text[k] in (" ", "\t", "\r", "\n"):
        k += 1
    if k < n and text[k] == "}":
        return k + 1
    return None


def strip_js_like(text: str, is_jsx: bool = False) -> str:
    n = len(text)
    out: List[str] = []
    i = 0
    in_template = False
    template_brace_stack: List[int] = []
    last_token: str | None = None

    while i < n:
        ch = text[i]

        if in_template:
            if ch == "\\":
                out.append(text[i:i + 2])
                i += 2
                continue
            if text[i:i + 2] == "${":
                out.append("${")
                template_brace_stack.append(1)
                in_template = False
                last_token = "{"
                i += 2
                continue
            if ch == "`":
                out.append("`")
                in_template = False
                last_token = "STR"
                i += 1
                continue
            out.append(ch)
            i += 1
            continue

        if ch in ("'", '"'):
            end = scan_quoted(text, i, ch)
            out.append(text[i:end])
            last_token = "STR"
            i = end
            continue

        if ch == "`":
            out.append("`")
            in_template = True
            i += 1
            continue

        if is_jsx and ch == "{":
            jsx_end = match_jsx_comment(text, i)
            if jsx_end is not None:
                i = finalize_comment_removal(out, text, jsx_end)
                continue

        if text[i:i + 2] == "//":
            if is_jsx and re.search(r"(?:^|[^a-zA-Z0-9_])(?:https?|wss?|ftp):$", "".join(out[-12:])):
                out.append("//")
                i += 2
                continue
            line_end = text.find("\n", i + 2)
            if line_end == -1:
                line_end = n
            elif line_end > 0 and text[line_end - 1] == "\r":
                line_end -= 1
            i = finalize_comment_removal(out, text, line_end)
            continue

        if text[i:i + 2] == "/*":
            block_end = text.find("*/", i + 2)
            comment_end = n if block_end == -1 else block_end + 2
            i = finalize_comment_removal(out, text, comment_end)
            continue

        if ch == "/":
            if last_token is None or last_token in REGEX_PREV_TOKENS:
                end = scan_regex(text, i)
                out.append(text[i:end])
                last_token = "REGEX"
                i = end
                continue
            out.append("/")
            last_token = "/"
            i += 1
            continue

        if template_brace_stack:
            if ch == "{":
                template_brace_stack[-1] += 1
            elif ch == "}":
                template_brace_stack[-1] -= 1
                if template_brace_stack[-1] == 0:
                    template_brace_stack.pop()
                    out.append("}")
                    in_template = True
                    i += 1
                    continue

        if is_ident_char(ch) and not ch.isdigit():
            j = i + 1
            while j < n and is_ident_char(text[j]):
                j += 1
            word = text[i:j]
            out.append(word)
            last_token = word
            i = j
            continue

        if ch.isdigit():
            j = i + 1
            while j < n and (text[j].isalnum() or text[j] in (".", "_")):
                j += 1
            out.append(text[i:j])
            last_token = "NUM"
            i = j
            continue

        if text[i:i + 2] in ("++", "--"):
            out.append(text[i:i + 2])
            last_token = "INC"
            i += 2
            continue

        out.append(ch)
        if ch not in (" ", "\t", "\r", "\n"):
            last_token = ch
        i += 1

    return "".join(out)


def strip_css(text: str) -> str:
    n = len(text)
    out: List[str] = []
    i = 0
    while i < n:
        ch = text[i]
        if ch in ("'", '"'):
            end = scan_quoted(text, i, ch)
            out.append(text[i:end])
            i = end
            continue
        if text[i:i + 2] == "/*":
            block_end = text.find("*/", i + 2)
            comment_end = n if block_end == -1 else block_end + 2
            i = finalize_comment_removal(out, text, comment_end)
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def strip_html(text: str) -> str:
    n = len(text)
    out: List[str] = []
    i = 0
    while i < n:
        if text[i:i + 4] == "<!--":
            end = text.find("-->", i + 4)
            comment_end = n if end == -1 else end + 3
            i = finalize_comment_removal(out, text, comment_end)
            continue
        out.append(text[i])
        i += 1
    return "".join(out)


def strip_sql(text: str) -> str:
    n = len(text)
    out: List[str] = []
    i = 0
    while i < n:
        ch = text[i]
        if ch in ("'", '"'):
            end = scan_quoted(text, i, ch)
            out.append(text[i:end])
            i = end
            continue
        if text[i:i + 2] == "--":
            line_end = text.find("\n", i + 2)
            if line_end == -1:
                line_end = n
            elif line_end > 0 and text[line_end - 1] == "\r":
                line_end -= 1
            i = finalize_comment_removal(out, text, line_end)
            continue
        if text[i:i + 2] == "/*":
            block_end = text.find("*/", i + 2)
            comment_end = n if block_end == -1 else block_end + 2
            i = finalize_comment_removal(out, text, comment_end)
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def strip_hash_comments(text: str, support_triple_quotes: bool = False) -> str:
    n = len(text)
    out: List[str] = []
    i = 0
    while i < n:
        ch = text[i]
        if support_triple_quotes and text[i:i + 3] in ('"""', "'''"):
            delim = text[i:i + 3]
            end = text.find(delim, i + 3)
            end = n if end == -1 else end + 3
            out.append(text[i:end])
            i = end
            continue
        if ch in ("'", '"'):
            end = scan_quoted(text, i, ch)
            out.append(text[i:end])
            i = end
            continue
        if ch == "#":
            if i == 0 and text.startswith("#!"):
                line_end = text.find("\n")
                line_end = n if line_end == -1 else line_end + 1
                out.append(text[:line_end])
                i = line_end
                continue
            if i == 0 or text[i - 1] in (" ", "\t", "\n", "\r"):
                line_end = text.find("\n", i + 1)
                if line_end == -1:
                    line_end = n
                elif line_end > 0 and text[line_end - 1] == "\r":
                    line_end -= 1
                i = finalize_comment_removal(out, text, line_end)
                continue
        out.append(ch)
        i += 1
    return "".join(out)


def strip_comments_by_ext(text: str, ext: str) -> str:
    if ext in JSX_EXTENSIONS:
        return strip_js_like(text, is_jsx=True)
    if ext in JS_EXTENSIONS:
        return strip_js_like(text, is_jsx=False)
    if ext in CSS_EXTENSIONS:
        return strip_css(text)
    if ext in HTML_EXTENSIONS:
        return strip_html(text)
    if ext in SQL_EXTENSIONS:
        return strip_sql(text)
    if ext in HASH_EXTENSIONS:
        return strip_hash_comments(text, support_triple_quotes=(ext == ".py"))
    return text


def collect_files(
    root: Path,
    extensions: Set[str],
    exclude_dirs: Set[str],
    include_generated: bool,
    self_path: Path,
) -> List[Path]:
    collected = []
    for dirpath, dirnames, filenames in os.walk(root):
        dirnames[:] = sorted(d for d in dirnames if d not in exclude_dirs)
        for filename in sorted(filenames):
            if filename in DEFAULT_EXCLUDE_FILES:
                continue
            file_path = Path(dirpath) / filename
            if not file_path.is_file():
                continue
            if file_path.resolve() == self_path:
                continue
            if not include_generated and file_path.name.lower().endswith(".d.ts"):
                continue
            if file_path.suffix.lower() in extensions:
                collected.append(file_path)
    return collected


def main() -> None:
    args = parse_arguments()
    root = Path(args.root).resolve()
    if not root.is_dir():
        print(f"Ошибка: директория '{root}' не существует.", file=sys.stderr)
        sys.exit(1)

    extensions = normalize_extensions(args.extensions) if args.extensions else set(DEFAULT_EXTENSIONS)
    exclude_dirs = set(DEFAULT_EXCLUDE_DIRS)
    if args.exclude_dirs:
        exclude_dirs |= parse_comma_separated(args.exclude_dirs)

    files = collect_files(
        root=root,
        extensions=extensions,
        exclude_dirs=exclude_dirs,
        include_generated=args.include_generated,
        self_path=Path(__file__).resolve(),
    )

    changed_stats: Dict[str, int] = {}
    for file_path in files:
        try:
            with open(file_path, "r", encoding="utf-8", newline="") as f:
                original = f.read()
        except (OSError, UnicodeDecodeError):
            continue

        cleaned = strip_comments_by_ext(original, file_path.suffix.lower())
        if cleaned != original:
            rel_path = file_path.relative_to(root).as_posix()
            removed_lines = original.count("\n") - cleaned.count("\n")
            changed_stats[rel_path] = removed_lines
            if not args.dry_run:
                with open(file_path, "w", encoding="utf-8", newline="") as f:
                    f.write(cleaned)

    mode = "DRY-RUN (файлы не изменены)" if args.dry_run else "Очищено файлов"
    print(f"{mode}: {len(changed_stats)} из {len(files)}")
    for path, lines_diff in changed_stats.items():
        print(f"  {path} (строк удалено: {lines_diff})")


if __name__ == "__main__":
    main()