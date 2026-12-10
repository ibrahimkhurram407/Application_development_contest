// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatusStepper, UrgencyBadge, GroupChip } from './components/ui.jsx';
import { CompatWeb } from './components/viz.jsx';
import { validate } from './pages/NewRequest.jsx';
import { validateDonorForm } from './pages/Donors.jsx';

describe('UI components', () => {
  it('stepper shows the three steps', () => {
    render(<StatusStepper status="Donor Found" />);
    ['Open', 'Donor Found', 'Fulfilled'].forEach((s) => expect(screen.getByText(s)).toBeInTheDocument());
  });
  it('stepper shows cancelled state', () => {
    render(<StatusStepper status="Cancelled" />);
    expect(screen.getByText(/cancelled/i)).toBeInTheDocument();
  });
  it('urgency badge renders label', () => { render(<UrgencyBadge urgency="Critical" />); expect(screen.getByText('Critical')).toBeInTheDocument(); });
  it('group chip renders group', () => { render(<GroupChip group="AB-" />); expect(screen.getByText('AB-')).toBeInTheDocument(); });
  it('compatibility web highlights exactly the donor groups for B-', () => {
    const { container } = render(<CompatWeb recipient="B-" />);
    expect(container.querySelectorAll('line')).toHaveLength(2); // B- and O-
  });
  it('compatibility web for AB+ draws all 8 lines', () => {
    const { container } = render(<CompatWeb recipient="AB+" />);
    expect(container.querySelectorAll('line')).toHaveLength(8);
  });
});

describe('client form validation', () => {
  const ok = { blood_group: 'O+', units: 2, hospital: 'Mayo', city: 'Lahore', contact: '03001234567' };
  it('request form passes valid input', () => expect(validate(ok)).toEqual({}));
  it('request form flags each bad field', () => {
    expect(Object.keys(validate({ blood_group: '', units: 0, hospital: '', city: '', contact: 'x' })).sort()).toEqual(['blood_group', 'city', 'contact', 'hospital', 'units']);
  });
  it('donor form rejects future date and bad phone', () => {
    const e = validateDonorForm({ name: 'Ali', phone: '123', blood_group: 'A+', city: 'Lahore', last_donation_date: '2999-01-01' });
    expect(Object.keys(e).sort()).toEqual(['last_donation_date', 'phone']);
  });
});
