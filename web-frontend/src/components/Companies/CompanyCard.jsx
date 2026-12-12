import { useNavigate } from 'react-router-dom';
import { NO_IMAGE_URL } from '../../utils/utils';
import CompanyRating from './CompanyRating';

const CompanyCard = ({ company }) => {
  const navigate = useNavigate();

  const handleImageError = (e) => {
    e.target.onerror = null;
    e.target.src = NO_IMAGE_URL;
  };

  return (
    <div className="company-card" onClick={() => navigate(`/companies/${company.id}`)}>
      <img
        src={company.imageUrl || NO_IMAGE_URL}
        alt={company.name}
        className="company-logo"
        onError={handleImageError}
      />
      <h3>{company.name}</h3>
      <CompanyRating rating={company.rating} />
      <p className="company-desc">{company.description?.slice(0, 100)}...</p>
    </div>
  );
};

export default CompanyCard;
