import { useState } from 'react';
import { addProductApi, fetchApi } from '../../api/api';
import { useQuery, useQueryClient } from '@tanstack/react-query';

const AddProductForm = ({ companyId, onClose }) => {
  const [name, setName] = useState('');
  const [cost, setCost] = useState('');
  const [amount, setAmount] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [imageUrl, setImageUrl] = useState('');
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
    if (!selectedCategoryId) {
      setError('Сначала создайте или выберите категорию');
      return;
    }
    if (!name.trim() || !cost || amount === '') return;
    setLoading(true);
    setError('');
    try {
      await addProductApi(name.trim(), cost, amount, selectedCategoryId, imageUrl);
      await queryClient.invalidateQueries({ queryKey: [`products_company${companyId}`] });
      await queryClient.invalidateQueries({ queryKey: ['products_all'] });
      setName('');
      setCost('');
      setAmount('');
      setImageUrl('');
      onClose && onClose();
    } catch (err) {
      setError('Не удалось добавить продукт: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form className="add-product-form" onSubmit={handleSubmit}>
      <h4>Добавить продукт</h4>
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
          {loading ? 'Добавление...' : 'Добавить'}
        </button>
        {onClose && (
          <button type="button" onClick={onClose}>
            Отмена
          </button>
        )}
      </div>
    </form>
  );
};

export default AddProductForm;
