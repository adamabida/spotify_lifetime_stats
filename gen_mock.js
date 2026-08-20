import { writeFileSync } from 'fs';

const artists = [
  "The Weeknd","Drake","Kendrick Lamar","Daft Punk","Frank Ocean",
  "Tyler the Creator","Radiohead","Childish Gambino","Billie Eilish","Arctic Monkeys",
  "Tame Impala","Flume","James Blake","Mac DeMarco","SZA",
  "Jorja Smith","Rex Orange County","Still Woozy","Steve Lacy","Clairo"
];
const tracks = [
  "Blinding Lights","God's Plan","HUMBLE.","Get Lucky","Nights",
  "EARFQUAKE","Karma Police","Redbone","Bad Guy","Do I Wanna Know?",
  "The Less I Know The Better","Rushing Back","Retrograde","Chamber of Reflection","Kill Bill",
  "Blue Lights","Best Friend","BS","Infrunami","Sofia"
];

const records = [];
for (let i = 0; i < 5000; i++) {
  const aIdx = Math.floor(Math.pow(Math.random(), 1.8) * artists.length);
  const tIdx = Math.floor(Math.pow(Math.random(), 1.8) * tracks.length);
  const ms = Math.floor(Math.random() * 250_000) + 30_000;
  records.push({
    master_metadata_track_name: tracks[tIdx],
    master_metadata_album_artist_name: artists[aIdx],
    ms_played: ms
  });
}

writeFileSync('mock_spotify_history.json', JSON.stringify(records));
console.log(`Written ${records.length} records.`);
