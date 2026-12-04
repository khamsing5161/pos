export type CustomerType = "person" | "company";
export type Gender = "male" | "female" | "other" | "";
export type PriceLevel = "retail" | "wholesale" | "level1" | "level2" | "level3" | "level4";

export interface VehicleDocument {
  name: string;
  /** Resized image data URL; empty for non-image files, which keep only their name. */
  image: string;
}

export interface Vehicle {
  id: string;
  photo: string;
  plateProvince: string;
  plate: string;
  brand: string;
  model: string;
  year: string;
  color: string;
  gear: string;
  engineNo: string;
  chassisNo: string;
  mileage: string;
  note: string;
  documents: VehicleDocument[];
}

export interface CustomerInput {
  name: string;
  type: CustomerType;
  company: string;
  gender: Gender;
  phone: string;
  email: string;
  province: string;
  district: string;
  village: string;
  priceLevel: PriceLevel;
  note: string;
  photo?: string;
  vehicles: Vehicle[];
}

export interface Customer extends CustomerInput {
  id: string;
  code: string;
  createdAt: string;
  updatedAt?: string;
}

