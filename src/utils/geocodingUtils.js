export const COUNTRY_LIST = [
  'Germany',
  'Ukraine',
  'Poland',
  'France',
  'Italy',
  'Spain',
  'United Kingdom',
  'USA',
  'Canada',
  'Australia',
  'Austria',
  'Switzerland',
  'Netherlands'
];

export const formatAddressForDisplay = (address) => {
  if (!address) return '';
  return address.trim();
};

export const validateLocationData = (country, city, address) => {
  const errors = {};
  let isValid = true;

  if (!country || country.trim() === '') {
    errors.country = 'Country is required';
    isValid = false;
  }
  if (!city || city.trim() === '') {
    errors.city = 'City is required';
    isValid = false;
  }
  if (!address || address.trim() === '') {
    errors.address = 'Full address is required';
    isValid = false;
  }

  return { isValid, errors };
};

export const buildNominatimQuery = (city, country, address) => {
  const parts = [];
  if (address) parts.push(address);
  if (city) parts.push(city);
  if (country) parts.push(country);
  return parts.join(', ');
};