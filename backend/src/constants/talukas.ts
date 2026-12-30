/**
 * Approximate centre of each taluka, for placing one marker per area. These are not addresses.
 * Check them against an official map before public use.
 */
export const TALUKA_CENTERS: Record<
  string,
  [latitude: number, longitude: number]
> = {
  Nanded: [19.14, 77.32],
  Ardhapur: [19.28, 77.38],
  Mudkhed: [19.15, 77.51],
  Bhokar: [19.22, 77.67],
  Biloli: [18.77, 77.73],
  Degloor: [18.55, 77.58],
  Kandhar: [18.87, 77.2],
  Loha: [18.96, 77.13],
  Naigaon: [18.85, 77.53],
  Hadgaon: [19.5, 77.66],
  Kinwat: [19.63, 78.2],
  Mahur: [19.85, 77.92],
  Dharmabad: [18.9, 77.85],
  Umri: [19.04, 77.65],
  Himayatnagar: [19.42, 77.87],
  Mukhed: [18.71, 77.37],
};
