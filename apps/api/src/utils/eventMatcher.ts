export function isEventSubscribed(subscribedFilters: string[], eventType: string): boolean {
  if (subscribedFilters.includes("*"))
 return true;

  return subscribedFilters.some((filter) => {
    if (filter === eventType)
     return true;
    

    if (filter.endsWith(".*")) {
      const prefix = filter.slice(0, -2);
      return eventType.startsWith(`${prefix}.`);
    }
    
    return false;
  });
}