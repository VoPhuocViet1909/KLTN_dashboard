export function BrandMark({ size }: { size: number }) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}posture-mark.svg`}
      width={size}
      height={size}
      className="shrink-0"
      alt=""
    />
  )
}
