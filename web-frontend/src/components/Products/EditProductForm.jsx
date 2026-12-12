import { useState } from 'react';
import { fetchApi, updateProductApi } from '../../api/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const EditProductForm = ({ product, companyId, onClose }) => {
  const [name, setName] = useState(product.name);
  const [cost, setCost] = useState(product.cost);
  const [amount, setAmount] = useState(product.amount);
  const [categoryId, setCategoryId] = useState(product.categoryId || '');
  const [imageUrl, setImageUrl] = useState(product.imageUrl || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const queryClient = useQueryClient();

  const { data: categories = [] } = useQuery({
    queryKey: ['categories'],
    queryFn: () => fetchApi('category'),
  });

  const selectedCategoryId = categoryId || categories[0]?.id || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await updateProductApi(product.id, {
        name,
        cost: Number(cost),
        amount: Number(amount),
        categoryId: selectedCategoryId,
        imageUrl,
      });
      await queryClient.invalidateQueries({ queryKey: [`products_company${companyId}`] });
      await queryClient.invalidateQueries({ queryKey: ['products_all'] });
      onClose();
    } catch (err) {
      setError(err.message || 'Не удалось обновить продукт');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="add-product-form" onSubmit={handleSubmit}>
      <h4>Редактировать продукт</h4>
      {error && <p className="error-msg">{error}</p>}
      <label>Категория:</label>
      <select required value={selectedCategoryId} onChange={(e) => setCategoryId(e.target.value)}>
        {categories.map((category) => (
          <option key={category.id} value={category.id}>
            {category.name}
          </option>
        ))}
      </select>
      <label>Название:</label>
      <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
      <label>Цена (BYN):</label>
      <input type="number" required min="1" step="1" value={cost} onChange={(e) => setCost(e.target.value)} />
      <label>Количество:</label>
      <input type="number" required min="0" step="1" value={amount} onChange={(e) => setAmount(e.target.value)} />
      <label>Ссылка на изображение товара:</label>
      <input
        type="url"
        value={imageUrl}
        onChange={(e) => setImageUrl(e.target.value)}
        placeholder="https://example.com/food.jpg"
      />
      <div className="form-row">
        <button type="submit" disabled={loading}>
          {loading ? 'Сохранение...' : 'Сохранить'}
        </button>
        <button type="button" onClick={onClose}>
          Отмена
        </button>
      </div>
    </form>
  );
};

export default EditProductForm;
