/** Loads a JSON file. The caller says what's in it, because the file isn't checked. */
export async function loadJson<Contents>(url: string): Promise<Contents> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Couldn't load ${url} (${response.status})`);
  }
  return response.json();
}
