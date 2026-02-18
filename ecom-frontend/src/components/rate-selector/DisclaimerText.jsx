
const DisclaimerText = ({ 
  text = "Discounts subject to availability. We'll come back to you by email if we have any questions about your discount eligibility. If you do not qualify, an additional cost may apply." 
}) => {
  return (
    <p className="text-sm text-gray-600 text-center mt-6">
      {text}
    </p>
  );
};

export default DisclaimerText;
