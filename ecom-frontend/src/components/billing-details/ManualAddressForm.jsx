import Input from '../shared/Input';
import { addressConfig } from './addressConfig';

const ManualAddressForm = ({ country, address, onChange, errors = {}, dynamicRules, onInteraction }) => {
    let fields = addressConfig[country] || addressConfig.DEFAULT;

    // Apply dynamic rules from Loqate "dry-run"
    if (dynamicRules) {
        // Handle State/Province
        if (dynamicRules.showState) {
            // Ensure State field exists if it's not already in the config
            const hasState = fields.find(f => f.key === 'state' || f.key === 'region' || f.key === 'province');
            if (!hasState) {
                // Determine where to insert 'state'. Usually after 'city' or before 'zip/postcode'
                const cityIndex = fields.findIndex(f => f.key === 'city');
                const stateField = { key: 'state', label: 'State / Province', widthClass: 'w-full md:w-1/2' };
                
                if (cityIndex !== -1) {
                    const newFields = [...fields];
                    newFields.splice(cityIndex + 1, 0, stateField);
                    fields = newFields;
                } else {
                    fields = [...fields, stateField];
                }
            }
        } else {
            // Remove state if it exists but dynamic rules say hide? 
            // Or only add if missing? The requirement says "AdministrativeArea: If this is supported... show the 'State/Province' field."
            // Implicitly, if not supported, maybe hide it? 
            // Let's assume we filter it out if showState is explicitly false, 
            // BUT careful about default configs that might need it.
            // For safety, let's only ADD if missing and required. 
            // Actually, if I select 'GB', showState should be false. GB config doesn't have state.
            // If I select a country not in config (DEFAULT), it has state. If dynamicRules.showState is false, should I remove it?
            // "Show the State/Province field" implies *conditional visibility*.
            
            // Let's effectively toggle it.
             fields = fields.filter(f => {
                if (f.key === 'state' || f.key === 'region' || f.key === 'province') {
                    return dynamicRules.showState;
                }
                return true;
            });
        }
    }

    return (
        <div className="flex flex-wrap -mx-2">
            {fields.map(field => (
                <div key={field.key} className={`px-2 mb-3 ${field.widthClass || 'w-full'}`}>
                    <Input
                        label={field.label}
                        name={field.key}
                        value={address[field.key] || ''}
                        onChange={e => onChange(field.key, e.target.value)}
                        placeholder=""
                        error={errors[field.key]}
                        onFocus={() => onInteraction && onInteraction()}
                    />
                </div>
            ))}
        </div>
    );
};
export default ManualAddressForm;
