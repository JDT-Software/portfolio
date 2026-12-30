import Image from "next/image";
import type { Copy, Picture, Stub } from "@/lib/types";

const isStub = (value: unknown): value is Stub => typeof value === "object" && value !== null && "stub" in value;

/** A marked gap for something only Jacques can supply. */
function StubNote({ children }: { children: string }) {
  return <span className="stub"><strong>To add: </strong>{children}</span>;
}

/** Real words, or a note saying which words are missing. */
export function Fill({ value }: { value: Copy }) {
  return isStub(value) ? <StubNote>{value.stub}</StubNote> : <>{value}</>;
}

export function Photo({ photo }: { photo: Picture | Stub }) {
  return (
    <div className="photo">
      {isStub(photo) ? <StubNote>{photo.stub}</StubNote> : <Image src={photo.src} alt={photo.alt} width={320} height={320} />}
    </div>
  );
}
