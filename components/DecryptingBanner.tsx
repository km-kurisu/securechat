"use client";

type Props = {
  isDecrypting: boolean;
};

export const DecryptingBanner = ({ isDecrypting }: Props) => {
  if (!isDecrypting) {
    return null;
  }
  return (
    <div className="flex items-center gap-2 bg-amber-50 px-4 py-2 text-sm text-amber-700">
      <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
      Decrypting messages
    </div>
  );
};
