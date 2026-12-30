import { isSamePlace } from './place.js';

describe('isSamePlace', () => {
  it.each([
    ['Shivaji Nagar', 'शिवाजी नगर'],
    ['Vazirabad', 'वजीराबाद'],
    ['Itwara', 'इतवारा'],
    ['Shivaji-Nagar', 'shivaji nagar'],
    ['Bahadarpura', 'बहादरपुरा'],
  ])('joins %s and %s', (a, b) => {
    expect(isSamePlace(a, b)).toBe(true);
    expect(isSamePlace(b, a)).toBe(true);
  });

  it.each([
    ['Shivaji Nagar', 'संभाजी नगर'],
    ['Shivaji Nagar', 'Sivaji Nagar'],
    ['', 'नगर'],
  ])('keeps %s and %s apart', (a, b) => {
    expect(isSamePlace(a, b)).toBe(false);
  });
});
