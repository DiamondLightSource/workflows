import { ScienceGroup } from "./types/__generated__/graphql";

const readableScienceGroupMap: {
  scienceGroup: ScienceGroup;
  readableString: string;
}[] = [
  { scienceGroup: "MX", readableString: "MX" },
  { scienceGroup: "EXAMPLES", readableString: "Examples" },
  { scienceGroup: "MAGNETIC_MATERIALS", readableString: "Magnetic Materials" },
  { scienceGroup: "CONDENSED_MATTER", readableString: "Soft Condensed Matter" },
  { scienceGroup: "IMAGING", readableString: "Imaging and Microscopy" },
  {
    scienceGroup: "BIO_CRYO_IMAGING",
    readableString: "Biological Cryo-Imaging",
  },
  { scienceGroup: "SURFACES", readableString: "Structures and Surfaces" },
  { scienceGroup: "CRYSTALLOGRAPHY", readableString: "Crystallography" },
  { scienceGroup: "SPECTROSCOPY", readableString: "Spectroscopy" },
];

export function scienceGroupToReadable(
  scienceGroup: ScienceGroup,
): string | undefined {
  const filteredValue = readableScienceGroupMap.reduce((current, entry) => {
    if (entry.scienceGroup === scienceGroup) {
      return entry;
    }
    return current;
  });
  return filteredValue.readableString;
}

export function readableToScienceGroup(
  readableScienceGroup: string,
): ScienceGroup | undefined {
  const filteredValue = readableScienceGroupMap.reduce((current, entry) => {
    if (entry.readableString === readableScienceGroup) {
      return entry;
    }
    return current;
  });
  return filteredValue.scienceGroup;
}

export function readableScienceGroupList(): string[] {
  return readableScienceGroupMap.map((entry) => entry.readableString);
}
