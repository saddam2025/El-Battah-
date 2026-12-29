import React from 'react';
import AudioCard from '../components/AudioCard';
export default function FinalScene({onRestart}){return <div className="panel"><AudioCard/><button className="secondary" onClick={onRestart}>Start again</button></div>}