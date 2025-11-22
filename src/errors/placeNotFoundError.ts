export class PlaceNotFoundError extends Error {
  constructor(placeName: string) {
    super(`Place "${placeName}" was not found`);
    this.name = 'PlaceNotFoundError';
  }
}

