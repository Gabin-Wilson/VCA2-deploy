/** Raw values of the library settings form, echoed back after an error. */
export interface ListingFormValues {
  visibility: "private" | "public";
  subject: string;
  level: string;
  description: string;
  allowRemix: boolean;
}

/** State returned by `updateListingAction` to the library settings form. */
export interface ListingFormState {
  error?: string;
  saved?: boolean;
  values?: ListingFormValues;
}
