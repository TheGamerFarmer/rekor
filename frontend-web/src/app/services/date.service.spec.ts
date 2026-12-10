import { TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { DateService } from './date.service';

describe('DateService', () => {
  let service: DateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DateService);
  });

  describe('monthToShortStr', () => {
    it.each([
      [1, 'Jan'],
      [2, 'Fev'],
      [3, 'Mar'],
      [4, 'Avr'],
      [5, 'Mai'],
      [6, 'Juin'],
      [7, 'Juil'],
      [8, 'Aout'],
      [9, 'Sep'],
      [10, 'Oct'],
      [11, 'Nov'],
      [12, 'Dec'],
    ])('should return %s for month %i', (month, expected) => {
      expect(service.monthToShortStr(month)).toBe(expected);
    });

    it.each([0, 13, -1, 15])('should throw an error for invalid month %i', (month) => {
      expect(() => service.monthToShortStr(month)).toThrow(`Invalid month: ${month}`);
    });

    it('should return a string', () => {
      expect(typeof service.monthToShortStr(1)).toBe('string');
    });
  });
});
