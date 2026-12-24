// Real renter photos. Only add ones the renter agreed to publish. The first is shown large;
// the rest fill the swipeable strip in this order. Before adding one: blur
// other vehicles' plates and save it as WebP in public/media/customers.
export interface CustomerPhoto {
  src: string;
  width: number;
  height: number;
  vi: string;
  en: string;
}

export const customerPhotos: CustomerPhoto[] = [
  {
    src: "/media/customers/renter-white-portrait.webp",
    width: 738,
    height: 1313,
    vi: "Khách thuê đội mũ bảo hiểm, mỉm cười trên chiếc VinFast màu trắng",
    en: "A renter in a helmet smiling on a white VinFast scooter",
  },
  {
    src: "/media/customers/renter-pink-peace.webp",
    width: 1282,
    height: 1695,
    vi: "Khách thuê đeo ba lô, giơ hai ngón tay chào trên chiếc VinFast màu hồng",
    en: "A renter with a backpack giving a peace sign on a pink VinFast scooter",
  },
  {
    src: "/media/customers/renter-white-street.webp",
    width: 1920,
    height: 1080,
    vi: "Khách thuê ngồi trên chiếc VinFast màu trắng bên đường phố rợp cây",
    en: "The renter seated on the white VinFast scooter beside a tree-lined street",
  },
  {
    src: "/media/customers/renter-white-welcome.webp",
    width: 738,
    height: 1313,
    vi: "Khách thuê dang rộng hai tay, cười tươi trên chiếc VinFast màu trắng",
    en: "The renter smiling with arms wide open on the white VinFast scooter",
  },
  {
    src: "/media/customers/renter-white-traffic.webp",
    width: 570,
    height: 759,
    vi: "Khách thuê lái chiếc VinFast màu trắng giữa đường phố đông xe",
    en: "A renter riding a white VinFast scooter on a busy city street",
  },
];
