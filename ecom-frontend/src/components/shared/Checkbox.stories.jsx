import Checkbox from './Checkbox';
import { useState } from 'react';

export default {
  title: 'Shared/Checkbox',
  component: Checkbox,
  argTypes: {
    checked: {
      control: 'boolean',
      description: 'Whether the checkbox is checked',
      table: { type: { summary: 'boolean' }, defaultValue: { summary: 'false' } },
    },
    onChange: {
      action: 'changed',
      description: 'Callback when checkbox state changes',
    },
    label: {
      control: 'text',
      description: 'Label text or JSX content',
    },
    id: {
      control: 'text',
      description: 'Unique identifier for the checkbox',
    },
    disabled: {
      control: 'boolean',
      description: 'Whether the checkbox is disabled',
      table: { defaultValue: { summary: 'false' } },
    },
    variant: {
      control: 'select',
      options: ['default', 'with-label'],
      description: 'Styling variant',
      table: { defaultValue: { summary: 'default' } },
    },
  },
  parameters: {
    layout: 'centered',
  },
};

const CheckboxWrapper = (args) => {
  const [checked, setChecked] = useState(args.checked);

  return (
    <Checkbox
      {...args}
      checked={checked}
      onChange={setChecked}
    />
  );
};

export const Default = CheckboxWrapper.bind({});
Default.args = {
  label: 'Accept terms and conditions',
  id: 'terms-checkbox',
};

export const Checked = CheckboxWrapper.bind({});
Checked.args = {
  checked: true,
  label: 'I agree to the Terms and Conditions',
  id: 'checked-checkbox',
};

export const WithoutLabel = CheckboxWrapper.bind({});
WithoutLabel.args = {
  id: 'no-label-checkbox',
};

export const Disabled = CheckboxWrapper.bind({});
Disabled.args = {
  disabled: true,
  label: 'Disabled checkbox',
  id: 'disabled-checkbox',
};

export const DisabledChecked = CheckboxWrapper.bind({});
DisabledChecked.args = {
  checked: true,
  disabled: true,
  label: 'Disabled and checked',
  id: 'disabled-checked-checkbox',
};

export const WithJSXLabel = () => {
  const [checked, setChecked] = useState(false);

  return (
    <Checkbox
      checked={checked}
      onChange={setChecked}
      label={
        <span>
          I agree to the{' '}
          <a href="#" className="text-blue-600 underline hover:text-blue-800">
            Terms and Conditions
          </a>
          {' '}and the{' '}
          <a href="#" className="text-blue-600 underline hover:text-blue-800">
            Privacy Policy
          </a>
        </span>
      }
      id="jsx-label-checkbox"
    />
  );
};
