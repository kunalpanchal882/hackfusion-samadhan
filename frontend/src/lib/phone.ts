/** "+919876543210" as people in India read it: "+91 98765 43210". Other numbers stay as they are. */
export const formatPhone = (phone: string) =>
  phone.replace(/^\+91(\d{5})(\d{5})$/, "+91 $1 $2");
