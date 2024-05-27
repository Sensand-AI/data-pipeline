import fs from "fs";

const path = '/Users/zac/Desktop/nnnco/8CF9574000002CC8';

// read all the files recursively in the path
const readFiles = (dir, files = []) => {
  fs.readdirSync(dir).forEach((file) => {
    const name = `${dir}/${file}`;
    if (fs.statSync(name).isDirectory()) {
      readFiles(name, files);
    } else {
      const namePartsByHyphen = name.split("-");
      const namePartsBySlash = name.split("/");
      const fileReading = fs.readFileSync(name, "utf8");

      if (!fileReading.startsWith("{")) return; // skip non-json payloads

      const readings = fileReading.split("}{");

      let readingIndex = 0;
      for (let reading of readings) {
        if (readings.length > 1) {
          reading =
            (readingIndex === 0 ? reading : `{${reading}`) +
            (readingIndex === readings.length - 1 ? "" : "}");
        }
        files.push({
          workspace_id: "5ccdb372-dda1-4a8b-a68b-65eee397d00d",
          property_id: "ec7b6f40-dbf9-42af-9a76-eef36931e1b5",
          device_id: namePartsBySlash[5],
          ts: new Date(...namePartsByHyphen.slice(4, 9)).toISOString(),
          reading: `\b${reading}\b`,
        });
        readingIndex++;
      }
    }
  });
};

const files = [];
readFiles(path, files);

// output files as csv
const csv =
  "workspace_id\tproperty_id\tdevice_id\tts\treading\n" +
  files
    .map((file) => {
      return `${file.workspace_id}\t${file.property_id}\t${file.device_id}\t${file.ts}\t${file.reading}`;
    })
    .join("\n");

fs.writeFileSync("output.csv", csv);
