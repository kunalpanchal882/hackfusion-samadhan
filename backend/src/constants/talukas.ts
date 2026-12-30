/** A point on the map, as latitude and longitude. */
export type Position = [latitude: number, longitude: number];

/**
 * The middle of each taluka: the point furthest from its border on OpenStreetMap. It is not the
 * taluka's main town and never an address.
 */
export const TALUKA_CENTERS: Record<string, Position> = {
  Nanded: [19.159, 77.265],
  Ardhapur: [19.268, 77.369],
  Mudkhed: [19.144, 77.476],
  Bhokar: [19.206, 77.75],
  Biloli: [18.771, 77.685],
  Degloor: [18.359, 77.461],
  Kandhar: [18.831, 77.24],
  Loha: [19, 77.127],
  Naigaon: [18.903, 77.518],
  Hadgaon: [19.397, 77.585],
  Kinwat: [19.774, 78.22],
  Mahur: [19.816, 77.981],
  Dharmabad: [18.926, 77.752],
  Umri: [19.053, 77.609],
  Himayatnagar: [19.383, 77.872],
  Mukhed: [18.642, 77.38],
};
