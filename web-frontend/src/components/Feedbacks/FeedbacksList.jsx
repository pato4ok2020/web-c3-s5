import Feedback from "./Feedback";

const FeedbacksList = (props) => {
  const {feedbacks} = props;

  if (feedbacks.length === 0) {
    return <p>Отзывов пока нет</p>;
  } else {
    const sorted = [...feedbacks].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt) || a.id.localeCompare(b.id)
    );
    return (
      <ul className="feedbacks-list">
        {sorted.map((fb) => (
          <li key={fb.id}>
            <Feedback feedback={fb} />
          </li>
        ))}
      </ul>
    );
  }
};

export default FeedbacksList;
