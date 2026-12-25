import {useContext, useState} from "react";
import {useQueryClient} from "@tanstack/react-query";
import {AppContext} from "../../context/AppContext";
import {deleteReviewApi, updateReviewApi} from "../../api/api";
import {formatDate} from "../../utils/utils";
import {showToast} from "../../utils/toast";

const Feedback = ({feedback}) => {
  const {id, text, rate, client, clientId, createdAt} = feedback;
  const {user} = useContext(AppContext);
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [newText, setNewText] = useState(text ?? "");
  const [newRate, setNewRate] = useState(String(rate));
  const [saving, setSaving] = useState(false);

  const isOwner = user?.role === "user" && user.id === clientId;
  const stars = "★".repeat(rate) + "☆".repeat(5 - rate);

  const refresh = () => queryClient.invalidateQueries({queryKey: ["review"]});

  const save = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      await updateReviewApi(id, newText, newRate);
      await refresh();
      setEditing(false);
    } catch (err) {
      showToast(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirm("Удалить отзыв?")) return;
    try {
      await deleteReviewApi(id);
      await refresh();
    } catch (err) {
      showToast(err.message);
    }
  };

  if (editing) {
    return (
      <form className="feedback-form" onSubmit={save}>
        <label>Оценка:</label>
        <select value={newRate} onChange={(event) => setNewRate(event.target.value)}>
          {[1, 2, 3, 4, 5].map((number) => (
            <option key={number} value={number}>
              {number} {"★".repeat(number)}
            </option>
          ))}
        </select>
        <label>Текст отзыва:</label>
        <textarea
          required
          rows={3}
          value={newText}
          onChange={(event) => setNewText(event.target.value)}
        />
        <div className="form-row">
          <button type="submit" disabled={saving}>
            {saving ? "Сохранение..." : "Сохранить"}
          </button>
          <button type="button" onClick={() => setEditing(false)}>
            Отмена
          </button>
        </div>
      </form>
    );
  }

  return (
    <div className="feedback">
      <div className="feedback-header">
        <strong>{client?.name || "Аноним"}</strong>
        <span className="stars">{stars}</span>
        <span className="feedback-date">{formatDate(createdAt)}</span>
      </div>
      <p>{text}</p>
      {isOwner && (
        <div className="feedback-actions">
          <button className="edit-btn" onClick={() => setEditing(true)}>
            Изменить
          </button>
          <button className="delete-btn" onClick={remove}>
            Удалить
          </button>
        </div>
      )}
    </div>
  );
};

export default Feedback;
