export const showToast = (text, type = "error") => {
  window.dispatchEvent(new CustomEvent("toast", {detail: {text, type}}));
};
