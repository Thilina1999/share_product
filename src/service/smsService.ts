import axios from "axios";

export const sendSMS = async (tel: string, message: string) => {
  return axios.get(process.env.SMS_URL as string, {
    params: {
      user_id: process.env.USER_ID,
      api_key: process.env.API_KEY,
      sender_id: process.env.SENDER_ID,
      to: tel,
      message,
      type: 'unicode'
    },
  });
};