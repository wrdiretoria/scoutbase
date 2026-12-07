/** Only accounts explicitly confirmed as QA by the project audit are hidden. */
const confirmedTestIds=new Set(['a65a91b5-d929-423d-82c9-aff7425eaa54','78b25906-3fed-4651-9709-93c3536e7ef6','a2d8e886-3270-4a94-abe0-8ba2c661f86b'])
export function isConfirmedTestAccount(id:string):boolean { return confirmedTestIds.has(id) }
