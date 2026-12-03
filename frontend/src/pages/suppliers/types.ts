export interface SupplierInput {
  name: string;
  phone: string;
  email: string;
  address: string;
  note: string;
  photo?: string;
  active: boolean;
}

export interface Supplier extends SupplierInput {
  /** Also the display code, e.g. SP-00001. */
  id: string;
  createdAt: string;
  updatedAt?: string;
}
