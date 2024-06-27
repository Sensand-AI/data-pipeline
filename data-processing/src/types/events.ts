export enum EventDetailType {
  NNNCOReadyToProcess = "data-processing.NNNCO.readyToProcess",
}

export type NNNCOReadyToProcessEventData = {
  deviceId: string;
  ts: string;
  readingList: unknown[];
  deviceName: string;
  deviceType: string;
};
