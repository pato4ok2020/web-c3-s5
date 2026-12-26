import {useParams} from "react-router-dom";
import {useQuery} from "@tanstack/react-query";
import {fetchApi} from "../../api/api";
import {calcCompanyRating, NO_IMAGE_URL} from "../../utils/utils";
import CompanyRating from "./CompanyRating";
import Feedbacks from "../Feedbacks/Feedbacks";
import ProductsList from "../Products/ProductsList";

const Company = () => {
  const {id: companyId} = useParams();

  const {
    data: company,
    isLoading: loadingCompany,
    error: errorCompany,
  } = useQuery({
    queryKey: ["companies", companyId],
    queryFn: () => fetchApi(`company/${companyId}`),
    retry: false,
  });

  const {data: feedbacks = [], isLoading: loadingFeedbacks} = useQuery({
    queryKey: ["review", companyId],
    queryFn: () => fetchApi(`company/${companyId}/review`),
    enabled: Boolean(company),
    retry: false,
  });

  if (loadingCompany) {
    return (
      <main>
        <h2>Загрузка...</h2>
      </main>
    );
  }

  if (errorCompany) {
    return (
      <main>
        <h2>{errorCompany.status === 404 ? "Компания не найдена" : errorCompany.message}</h2>
      </main>
    );
  }

  if (!company) {
    return (
      <main>
        <h2>Компания не найдена</h2>
      </main>
    );
  }

  const rating = calcCompanyRating(feedbacks);

  const handleImageError = (e) => {
    e.target.onerror = null;
    e.target.src = NO_IMAGE_URL;
  };

  return (
    <main className="company-page">
      <img
        src={company.imageUrl || NO_IMAGE_URL}
        alt={company.name}
        className="company-banner"
        onError={handleImageError}
      />
      <h2>{company.name}</h2>
      <CompanyRating rating={rating} />
      <p className="company-desc">{company.description}</p>

      <section className="company-products">
        <h3>Меню</h3>
        <ProductsList companyId={companyId} showCart />
      </section>

      <section>
        {loadingFeedbacks ? (
          <p>Загрузка отзывов...</p>
        ) : (
          <Feedbacks feedbacks={feedbacks} companyId={companyId} />
        )}
      </section>
    </main>
  );
};

export default Company;
