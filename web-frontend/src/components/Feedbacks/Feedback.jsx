import { formatDate } from '../../utils/utils';

const Feedback = ({ feedback }) => {
  const { text, rate, client, createdAt } = feedback;
  const stars = '★'.repeat(rate) + '☆'.repeat(5 - rate);

  return (
    <div className="feedback">
      <div className="feedback-header">
        <strong>{client?.name || 'Аноним'}</strong>
        <span className="stars">{stars}</span>
        <span className="feedback-date">{formatDate(createdAt)}</span>
      </div>
      <p>{text}</p>
    </div>
  );
};

export default Feedback;
