import {useEffect, useState} from "react";

const Toaster = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const onToast = ({detail}) => {
      const id = crypto.randomUUID();
      setToasts((list) => [...list, {...detail, id}]);
      setTimeout(() => setToasts((list) => list.filter((toast) => toast.id !== id)), 4000);
    };
    window.addEventListener("toast", onToast);
    return () => window.removeEventListener("toast", onToast);
  }, []);

  return (
    <div className="toaster" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>{toast.text}</div>
      ))}
    </div>
  );
};

export default Toaster;
