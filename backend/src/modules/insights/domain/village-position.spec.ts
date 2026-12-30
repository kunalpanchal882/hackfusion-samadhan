import { TALUKA_CENTERS } from '../../../constants/talukas.js';
import { villagePosition } from './village-position.js';

describe('villagePosition', () => {
  it.each([
    ['Loha', 'Loha Town'],
    ['Hadgaon', 'Tamsa'],
    ['Hadgaon', 'Main road, Tamsa'],
    ['Hadgaon', 'तामसा'],
    ['Nanded', 'shivaji-nagar'],
  ])('finds %s, %s', (taluka, locality) => {
    expect(villagePosition(taluka, locality)).toBeDefined();
  });

  it('looks only inside the named taluka, and never guesses', () => {
    expect(villagePosition('Nanded', 'Tamsa')).toBeUndefined();
    expect(villagePosition('Loha', 'Behind the school')).toBeUndefined();
    expect(villagePosition('Nowhere', 'Tamsa')).toBeUndefined();
  });

  it('knows the main town of every taluka', () => {
    for (const taluka of Object.keys(TALUKA_CENTERS)) {
      expect(villagePosition(taluka, `${taluka} Town`)).toBeDefined();
    }
  });
});
