import { useMediaQuery } from 'react-responsive';

function highlightDescription(text) {
  if (!text) return null;
  const phrases = [
    'General Partner or Investment Firm',
    'greater than $200mn',
    'less than $200mn'
  ];
  const regex = new RegExp(`(${phrases.map(p => p.replace(/([.*+?^=!:${}()|[\]\\])/g, "\\$1")).join('|')})`, 'g');
  const parts = text.split(regex);
  return parts.map((part, i) =>
    phrases.includes(part)
      ? <span key={i} className="font-semibold text-black">{part}</span>
      : part
  );
}

const RateCard = ({ rate, isSelected, onSelect }) => {
  return (
    <div
      className={`h-[156px] flex flex-col rounded-[8px] transition-all duration-200 cursor-pointer md:cursor-default border ${isSelected ? 'border-[1px] border-solid border-black' : 'border-[1px] border-solid border-[var(--Core-Colours-Stroke-Neutral_grey-StrokeNeutral_grey_subtle,#D0D5DD)]'}`}
      style={{
        boxShadow: 'var(--Level2PositionX,0px) var(--Level2PositionY,8px) var(--Level2Blur,16px) var(--Level2Spread,-4px) var(--Level2ShadowElevationLevel2,rgba(16,24,40,0.06))',
        background: 'var(--Core-Colours-Backgrounds-Neutral_grey-BgNeutral_grey_subtle, #F9FAFB)'
      }}
      onClick={onSelect}
    >
      {/* Top: Title section */}
      <div
        className="h-[50px] flex items-center px-4 font-semibold text-[16px] leading-[24px] text-neutral-950 bg-white rounded-t-[8px]"
      >
        {rate.title}
      </div>
      {/* Bottom: Description/details section */}
      <div
        className="flex-1 text-sm flex flex-col justify-between px-4 py-2 overflow-hidden"
      >
        {typeof rate.price === 'number' && (
          <div className="text-base font-semibold text-blue-700 mb-1">
            ${rate.price}
          </div>
        )}
        {rate.addOns && rate.addOns.length > 0 && (
          <div className="mb-2">
            <div className="text-xs text-gray-500 font-medium mb-1">Add-ons available:</div>
            <ul className="list-disc pl-5">
              {rate.addOns.map(addOn => (
                <li key={addOn.id} className="text-xs text-gray-700 flex justify-between">
                  <span>{addOn.name}</span>
                  <span className="text-gray-500">${addOn.price}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {rate.descriptionIntro ? (
          <>
            <div
              className="mb-1 flex items-center"
              style={{
                width: '322.67px',
                height: '36px',
                fontSize: '12px',
                lineHeight: '18px',
                color: '#475467',
                verticalAlign: 'middle',
                background: 'var(--Core-Colours-Backgrounds-Neutral_grey-BgNeutral_grey_subtle, #F9FAFB)',
                opacity: 1
              }}
            >
              <span style={{
                fontSize: '12px',
                lineHeight: '18px',
                color: '#475467',
                verticalAlign: 'middle',
                opacity: 1
              }}>{rate.descriptionIntro}</span>
            </div>
            <p className="text-[12px] text-gray-600 leading-relaxed" style={{maxWidth: '322.67px', wordBreak: 'break-word'}}>
              {highlightDescription(rate.description)}
            </p>
          </>
        ) : (
          <div
            className="mt-1 mb-1 flex items-center"
            style={{
              width: '322.67px',
              height: '36px',
              fontSize: '12px',
              lineHeight: '18px',
              color: '#475467',
              fontWeight: 400,
              fontStyle: 'normal',
              letterSpacing: '0px',
              verticalAlign: 'middle',
              background: 'var(--Core-Colours-Backgrounds-Neutral_grey-BgNeutral_grey_subtle, #F9FAFB)',
              opacity: 1,
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <span style={{
              fontSize: '12px',
              lineHeight: '18px',
              color: '#475467',
              verticalAlign: 'middle',
              opacity: 1
            }}>{highlightDescription(rate.description)}</span>
          </div>
        )}
      </div>

    </div>
  );
}
export default RateCard;
