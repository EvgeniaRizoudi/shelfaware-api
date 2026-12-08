import { MAIN, orderPlaces, takePlaces, type Worker } from './place-access.js';

const place = (id: number, code: string) => ({
  id,
  code,
  nameEn: code,
  nameEl: code,
});
const worker = (roleName: string, ...codes: string[]): Worker => ({
  roleName,
  places: codes.map((code, index) => place(index + 1, code)),
});
const codes = (places: { code: string }[]) => places.map((p) => p.code);

describe('place access', () => {
  const cook = worker('staff', 'TAVERN');
  const chef = worker('manager', 'MAIN_KITCHEN', 'TAVERN');

  it('keeps staff on their own shelf for dry products', () => {
    expect(codes(orderPlaces(cook, 'DRY'))).toEqual(['TAVERN']);
    expect(orderPlaces(cook, 'VEG')).toEqual([]);
    expect(codes(takePlaces(cook, 'BEV'))).toEqual(['TAVERN']);
    expect(codes(takePlaces(cook, 'VEG'))).toEqual([MAIN]);
  });

  it('lets managers choose a shelf, or main storage when ordering', () => {
    expect(codes(orderPlaces(chef, 'DRY'))).toEqual([
      'MAIN_KITCHEN',
      'TAVERN',
      MAIN,
    ]);
    expect(codes(takePlaces(chef, 'DRY'))).toEqual(['MAIN_KITCHEN', 'TAVERN']);
  });

  it('keeps main dry storage for the storekeeper', () => {
    expect(codes(takePlaces(worker('storekeeper'), 'DRY'))).toEqual([MAIN]);
  });
});
