import {useContext, useState} from "react";
import {useNavigate} from "react-router-dom";
import {useQueryClient} from "@tanstack/react-query";
import {AppContext} from "../../context/AppContext";
import {deleteAccountApi, updateAccountApi} from "../../api/api";
import {showToast} from "../../utils/toast";

const AccountSettings = ({withName = false}) => {
  const {user, setUser} = useContext(AppContext);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(user.email ?? "");
  const [name, setName] = useState(user.name ?? "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    const data = {};
    if (email !== user.email) data.email = email;
    if (password) data.password = password;
    if (withName && name.trim() !== user.name) data.name = name.trim();
    if (!Object.keys(data).length) {
      setError("Нет изменений");
      return;
    }
    setLoading(true);
    try {
      await updateAccountApi(data);
      setUser({
        ...user,
        ...(data.email ? {email: data.email} : {}),
        ...(data.name ? {name: data.name} : {}),
      });
      if (data.name) await queryClient.invalidateQueries({queryKey: ["review"]});
      setPassword("");
      setOpen(false);
      showToast("Данные обновлены", "success");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm("Удалить аккаунт? Это действие необратимо.")) return;
    try {
      await deleteAccountApi();
      queryClient.clear();
      setUser({});
      navigate("/");
      showToast("Аккаунт удалён", "success");
    } catch (err) {
      showToast(err.message);
    }
  };

  return (
    <section className="office-section">
      <div className="section-header">
        <h3>Настройки аккаунта</h3>
        <button onClick={() => setOpen(!open)}>{open ? "Скрыть" : "Изменить данные"}</button>
      </div>

      {open && (
        <form className="add-product-form" onSubmit={handleSubmit}>
          {error && <p className="error-msg">{error}</p>}
          {withName && (
            <>
              <label>Имя:</label>
              <input type="text" required value={name} onChange={(event) => setName(event.target.value)} />
            </>
          )}
          <label>Email:</label>
          <input type="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          <label>Новый пароль (оставьте пустым, чтобы не менять):</label>
          <input
            type="password"
            minLength={6}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <div className="form-row">
            <button type="submit" disabled={loading}>
              {loading ? "Сохранение..." : "Сохранить"}
            </button>
            <button type="button" onClick={() => setOpen(false)}>
              Отмена
            </button>
          </div>
        </form>
      )}

      <button className="delete-btn account-delete" onClick={handleDelete}>
        Удалить аккаунт
      </button>
    </section>
  );
};

export default AccountSettings;
