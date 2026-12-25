import {useState} from "react";
import {useQueryClient} from "@tanstack/react-query";
import {createCategoryApi} from "../../api/api";
import {showToast} from "../../utils/toast";

const CategoryCreateForm = () => {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    try {
      await createCategoryApi(name.trim());
      await queryClient.invalidateQueries({queryKey: ["categories"]});
      setName("");
      showToast("Категория добавлена", "success");
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="add-product-form" onSubmit={handleSubmit}>
      <h4>Новая категория</h4>
      <label>Название категории:</label>
      <input
        type="text"
        required
        maxLength={100}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <div className="form-row">
        <button type="submit" disabled={loading}>
          {loading ? "Добавление..." : "Добавить категорию"}
        </button>
      </div>
    </form>
  );
};

export default CategoryCreateForm;
