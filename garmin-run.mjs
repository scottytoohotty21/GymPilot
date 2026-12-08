import {readFitMessages,readFitUnsignedField,fitTimestampToUnixMilliseconds} from "./fit-message-reader.mjs";

const maxFileBytes = 5*1024*1024;
const error = text => new Error("GARMIN: "+text);

export async function readGarminRun(file) {
  if (!file?.name?.toLowerCase().endsWith(".fit") || !file.size || file.size > maxFileBytes)
    throw error("Choose one .FIT activity file up to 5 MB. If Garmin downloaded a ZIP, extract it first.");
  // FIT global message 18 is Session. Keep no route or sensor records.
  const {messages:sessions} = readFitMessages(await file.arrayBuffer(),{messageNumbers:[18],maxInputBytes:maxFileBytes});
  if (sessions.length !== 1) throw error("Choose a FIT file with one completed run.");
  const session=sessions[0];
  const raw = (id, type=6, size=4) =>
    readFitUnsignedField(session.fields.find(f=>f.fieldNumber===id),type,size,session.littleEndian);
  if (raw(5,0,1) !== 1) throw error("This importer is for runs. Bike and swim can still be logged by hand.");
  const startRaw=raw(2);
  const millis=raw(8) ?? raw(7);
  const metres=raw(9)/100;
  const seconds=Math.round(millis/1000);
  if (startRaw==null || !Number.isFinite(metres) || metres<20 ||
      !Number.isSafeInteger(seconds) || seconds<1 || seconds>=1000*3600)
    throw error("The run is missing a valid start time, duration or distance.");
  const start=new Date(fitTimestampToUnixMilliseconds(startRaw));
  const y=start.getFullYear(),m=String(start.getMonth()+1).padStart(2,"0"),d=String(start.getDate()).padStart(2,"0");
  return {date:y+"-"+m+"-"+d,seconds,metres,key:start.toISOString()+":"+seconds+":"+metres.toFixed(2)};
}
