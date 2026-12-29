import React from 'react';
import MemoryCard from '../components/MemoryCard';
import {memories} from '../data/memories';
export default function JourneyScene({index,onNext}){return <div className="panel"><MemoryCard memory={memories[index]}/><button onClick={onNext}>Continue <span aria-hidden="true">→</span></button></div>}