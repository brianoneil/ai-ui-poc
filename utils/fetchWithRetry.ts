/**
 * Fetch with timeout and retry logic
 * Simplified version for the weather service
 * 
 * @param url The URL to fetch
 * @param options Request options
 * @param timeout Timeout in milliseconds (default: 10000ms)
 * @param retries Number of retry attempts (default: 2)
 * @param retryDelay Delay between retries in milliseconds (default: 1000ms)
 * @returns Promise with Response
 */
export async function fetchWithRetry(
  url: string,
  options: RequestInit = {},
  timeout: number = 10000,
  retries: number = 2,
  retryDelay: number = 1000
): Promise<Response> {
  let lastError: Error | null = null;
  
  // Try the request with retries
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      // Create an AbortController for timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);
      
      // Make the request
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      
      // Clear the timeout
      clearTimeout(timeoutId);
      
      // Return successful response (even if not 2xx - let caller handle)
      return response;
      
    } catch (error) {
      lastError = error as Error;
      
      // Check if it's a timeout error
      const isTimeout = error instanceof Error && 
        (error.name === 'AbortError' || error.message.includes('timeout') || error.message.includes('aborted'));
      
      // Check if it's a network error
      const isNetworkError = error instanceof Error && 
        (error.message.includes('network') || error.message.includes('Failed to fetch'));
      
      // Log the attempt with more details
      const errorType = isTimeout ? 'TIMEOUT' : isNetworkError ? 'NETWORK' : 'OTHER';
      if (attempt < retries) {
        console.log(`[fetchWithRetry] Attempt ${attempt + 1} failed (${errorType}): ${error instanceof Error ? error.message : 'Unknown error'}. Retrying in ${retryDelay}ms...`);
        console.log(`   URL: ${url.substring(0, 100)}...`);
        console.log(`   Timeout setting: ${timeout}ms`);
        
        // Wait before retrying
        await new Promise(resolve => setTimeout(resolve, retryDelay));
      } else {
        console.warn(`[fetchWithRetry] All ${retries + 1} attempts failed for ${url}`);
        console.warn(`   Error type: ${errorType}`);
        console.warn(`   Last error: ${error instanceof Error ? error.message : 'Unknown'}`);
      }
      
      // If it's not a timeout or network error, don't retry
      if (!isTimeout && !isNetworkError && error instanceof Error) {
        throw error;
      }
    }
  }
  
  // All retries exhausted
  throw new Error(`Request failed after ${retries + 1} attempts: ${lastError?.message || 'Unknown error'}`);
}

