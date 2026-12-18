import Image from 'next/image';

export function Logo() {
  return (
    <span
      className="seguev-logo relative inline-block h-[47px] w-[115px] shrink-0"
      role="img"
      aria-label="SegueV"
    >
      <Image
        src="/images/seguev-logo.svg"
        alt=""
        aria-hidden="true"
        width={115}
        height={47}
        className="seguev-logo-light h-full w-full"
      />
      <Image
        src="/images/seguev-logo-dark.svg"
        alt=""
        aria-hidden="true"
        width={115}
        height={47}
        className="seguev-logo-dark absolute inset-0 h-full w-full"
      />
    </span>
  );
}
