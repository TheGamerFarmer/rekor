import { Service } from '@angular/core';

@Service()
export class DateService {
  // Prints the month into an adaptated display list format used on evenements and documents
  monthToShortStr(month: number): string {
    // Date format : 'yyyy-mm-dd'
    if (month === 1) {
      return 'Jan';
    } else if (month === 2) {
      return 'Fev';
    } else if (month === 3) {
      return 'Mar';
    } else if (month === 4) {
      return 'Avr';
    } else if (month === 5) {
      return 'Mai';
    } else if (month === 6) {
      return 'Juin';
    } else if (month === 7) {
      return 'Juil';
    } else if (month === 8) {
      return 'Aout';
    } else if (month === 9) {
      return 'Sep';
    } else if (month === 10) {
      return 'Oct';
    } else if (month === 11) {
      return 'Nov';
    } else if (month === 12) {
      return 'Dec';
    } else {
      throw new Error('Invalid month: ' + month);
    }
  }
}
