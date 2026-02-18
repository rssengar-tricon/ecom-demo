import GroupDiscountIcon from '../../assets/icons/group-discount/Featured icon.svg';

const GroupDiscount = ({ data = {} }) => {
  const heading = data.heading || '';
  const subheading = data.subheading || '';

  return (
    <div
      className="flex items-center bg-transparent w-full gap-4"
      style={{
        minHeight: '44px',
        opacity: 1,
        boxSizing: 'border-box',
        paddingLeft: '80px',
        paddingRight: '30px',
      }}
    >
      {/* Icon */}
      <div className="flex-shrink-0 flex items-center justify-center" style={{ width: '44px', height: '44px', minWidth: '44px', backgroundColor: '#D0D5DD', borderRadius: '8px' }}>
        <img
          src={GroupDiscountIcon}
          alt="Group discount"
          className="w-11 h-11"
        />
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-gray-900 m-0 leading-tight mb-1" style={{ fontSize: '16px' }}>
          {heading}
        </h3>
        <p className="m-0 leading-tight" style={{ color: '#667085', fontSize: '12px' }}>
          {subheading}
        </p>
      </div>
    </div>
  );
};

export default GroupDiscount;
