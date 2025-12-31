/**
 * Validation result interface
 */
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

/**
 * Common validation utilities for API services
 */
export class ValidationUtils {
  
  /**
   * Validate latitude/longitude coordinate string
   * Expected format: "lat,lon" (e.g., "37.7749,-122.4194")
   */
  static validateCoordinates(coords: string): ValidationResult {
    const errors: string[] = [];
    
    if (!coords || typeof coords !== 'string') {
      errors.push('Coordinates must be a non-empty string');
      return { isValid: false, errors };
    }
    
    const coordPattern = /^[-\d.]+,[-\d.]+$/;
    if (!coordPattern.test(coords)) {
      errors.push('Coordinates must be in format "lat,lon" (e.g., "37.7749,-122.4194")');
      return { isValid: false, errors };
    }
    
    const [latStr, lonStr] = coords.split(',');
    const lat = parseFloat(latStr);
    const lon = parseFloat(lonStr);
    
    if (isNaN(lat) || lat < -90 || lat > 90) {
      errors.push('Latitude must be a number between -90 and 90');
    }
    
    if (isNaN(lon) || lon < -180 || lon > 180) {
      errors.push('Longitude must be a number between -180 and 180');
    }
    
    return { isValid: errors.length === 0, errors };
  }
  
  /**
   * Validate required string parameter
   */
  static validateRequiredString(
    value: any, 
    fieldName: string, 
    minLength: number = 1
  ): ValidationResult {
    const errors: string[] = [];
    
    if (value === undefined || value === null) {
      errors.push(`${fieldName} is required`);
      return { isValid: false, errors };
    }
    
    if (typeof value !== 'string') {
      errors.push(`${fieldName} must be a string`);
      return { isValid: false, errors };
    }
    
    if (value.length < minLength) {
      errors.push(`${fieldName} must be at least ${minLength} character${minLength > 1 ? 's' : ''} long`);
    }
    
    return { isValid: errors.length === 0, errors };
  }
}

