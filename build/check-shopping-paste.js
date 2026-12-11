// Runs with the real paste, shopping metadata, and sync helpers; no browser or network.
const requireShoppingPaste = (condition, message) => { if (!condition) throw new Error(message); };
// Classification is unchanged; these fixtures exercise product data extraction.
inferBottleClassification = () => null;
const migrateBarItem = (item) => item;
const refreshBundledCocktailSources = (item) => item;
const normalizeSpecialtyLiqueurIngredients = (item) => item;
const listing = `**Espolon Blanco Tequila**

See More [Espolon](https://www.totalwine.com/spirits/brand/espolon)
750ml bottle
**$25.99**
4.7 out of 5, average rating value. 322 reviews.

4.7 (322)
Size
[200ml (Single)](https://www.totalwine.com/p/2126282771-1)[375ml (Single)](https://www.totalwine.com/p/228691375-1)
[750ml (Single)](https://www.totalwine.com/p/96445750-1)[1L (Single)](https://www.totalwine.com/p/96445010-1)[1.75L (Single)](https://www.totalwine.com/p/96445175-1)
Pick Up
In stock
Delivery
Check eligibility
LakelineCheck nearby stores
Aisle 09 Right
|
Bay 09, Shelf 05`;
const parsed = parseBottlePaste(listing);
for (const control of ['Zoom', 'ZOOM', 'Zoom in', 'Zoom out', 'Click to zoom', 'View larger image', '[Zoom](https://www.totalwine.com/image.jpg)', '[Zoom](#)', '[Zoom](javascript:void(0))']) {
    requireShoppingPaste(parseBottlePaste(control + '\n\n' + listing).name === 'Espolon Blanco Tequila', 'Skip image control: ' + control);
}
requireShoppingPaste(parseBottlePaste('Zoom\n[Zoom](#)').name === '', 'Image controls alone are not a product name');
requireShoppingPaste(parseBottlePaste('Zoom Vodka\n$25.99').name === 'Zoom Vodka', 'Keep product names containing Zoom');
for (const [key, expected] of Object.entries({
    name: 'Espolon Blanco Tequila', price: 25.99, brand: 'Espolon', size: '750ml',
    totalWineUrl: 'https://www.totalwine.com/p/96445750-1', storeName: 'Lakeline',
    totalWineLocation: 'Aisle 09, Right, Bay 09, Shelf 05', rating: 4.7, reviewCount: 322
})) requireShoppingPaste(parsed[key] === expected, 'Product paste field mismatch: ' + key);

const plain = parseBottlePaste(listing.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace('LakelineCheck', 'Lakeline\nCheck'));
requireShoppingPaste(plain.price === 25.99 && plain.storeName === 'Lakeline', 'Plain text paste');
requireShoppingPaste(plain.totalWineUrl === '', 'Do not invent missing product links');
const simple = parseBottlePaste('Gift bag');
requireShoppingPaste(simple.name === 'Gift bag' && simple.price === '' && simple.size === '' && simple.rating === '', 'Missing fields stay blank');
const compact = parseBottlePaste('A bottle\n$1,025.99\n4.8 (1,234)\nBack wall');
requireShoppingPaste(compact.price === 1025.99 && compact.rating === 4.8 && compact.reviewCount === 1234 && compact.totalWineLocation === 'Backwall', 'Compact ratings, currency, and backwall');
const liter = parseBottlePaste(listing.replace('750ml bottle', '1 L bottle'));
requireShoppingPaste(liter.size === '1L' && liter.totalWineUrl.endsWith('/96445010-1'), 'Choose selected liter variant');
const uncertain = parseBottlePaste(listing.replace('750ml bottle', 'A bottle'));
requireShoppingPaste(uncertain.totalWineUrl === '', 'Do not guess between size variants');
const malformed = parseBottlePaste('A bottle\n[link](https://)');
requireShoppingPaste(!shoppingOnlyProductDetails({url: malformed.totalWineUrl}).url, 'Malformed links stay empty');
const unsafe = shoppingOnlyProductDetails({url: 'javascript:alert(1)', rating: 6, reviewCount: -1});
requireShoppingPaste(Object.keys(unsafe).length === 0, 'Reject unsafe links and invalid ratings');

const item = {
    id: 'gift', name: parsed.name, recipient: 'Alex', price: parsed.price, location: parsed.totalWineLocation,
    ...shoppingOnlyProductDetails({...parsed, url: parsed.totalWineUrl})
};
const restored = sanitizeShoppingOnlyItems(JSON.parse(JSON.stringify([item])))[0];
requireShoppingPaste(stableJson(restored) === stableJson(item), 'Product fields survive save and import sanitization');
const original = {id: 'old', name: 'Gift bag', recipient: '', price: '', location: ''};
requireShoppingPaste(stableJson(sanitizeShoppingOnlyItems([original])[0]) === stableJson(original), 'Legacy shopping items remain unchanged');
const snapshot = {shoppingOnlyItems: [item]};
requireShoppingPaste(syncDataFingerprint(snapshot) !== syncDataFingerprint({shoppingOnlyItems: [{...item, size: '1L'}]}), 'Sync detects product metadata edits');
requireShoppingPaste(syncDataFingerprint(snapshot) === syncDataFingerprint({shoppingOnlyItems: [restored]}), 'Sync fingerprint survives round trip');
console.log('SHOPPING PASTE OK product fields, exact prices, size links, plain text, safe metadata, and sync round trips');
