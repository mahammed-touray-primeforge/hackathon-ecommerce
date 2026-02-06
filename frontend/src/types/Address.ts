// DTO for creating an address
export interface AddressCreateDto {
  unitNumber: string;
  streetNumber: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postalCode: string;
  country: string;
}

// DTO for reading an address
export interface AddressReadDto {
  id: string;
  unitNumber: string;
  streetNumber: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postalCode: string;
  country: string;
}
