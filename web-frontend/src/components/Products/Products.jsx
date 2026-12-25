import {useState} from "react";
import {useQuery} from "@tanstack/react-query";
import {fetchApi} from "../../api/api";
import ProductsList from "./ProductsList";

const Products = () => {
  const [categoryId, setCategoryId] = useState("");

  const {data: categories = []} = useQuery({
    queryKey: ["categories"],
    queryFn: () => fetchApi("category"),
  });

  return (
    <main className="products-page">
      <h2>Все продукты</h2>
      <div className="products-filter">
        <label>Категория:</label>
        <select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">Все категории</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      </div>
      <ProductsList showCart categoryId={categoryId} />
    </main>
  );
};

export default Products;
