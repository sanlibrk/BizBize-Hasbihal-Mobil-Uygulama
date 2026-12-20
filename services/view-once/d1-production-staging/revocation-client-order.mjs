// Requires the caller to provide an already-authenticated, age-checked revocation
// callback bound to an approved HTTPS deployment. Rejecting preserves retryability.
export async function closeWithPhotoRevocation({ close, notify, pairId, wasTwoPerson }) {
  await close();
  if (wasTwoPerson) await notify('pair', { pairId });
}
export async function deleteWithPhotoRevocation({ dropPair, notify, eraseProfile, deleteIdentity, verified }) {
  if (verified) {
    await dropPair();
    await notify('account', {});
    await eraseProfile();
  }
  await deleteIdentity();
}
