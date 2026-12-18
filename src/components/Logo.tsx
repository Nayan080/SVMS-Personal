import Image from 'next/image';

export function Logo() {
  return (
    <Image
      src="/images/seguev-logo.svg"
      alt="SegueV"
      width={115}
      height={47}
      className="h-auto w-[115px] shrink-0"
    />
  );
}
