import React from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import styles from './RoboticsHeader.module.css';

function RoboticsHeader() {
  return (
    <div className={clsx('hero hero--primary', styles.roboticsHero)}>
      <div className="container">
        <h1 className="hero__title">Physical AI & Humanoid Robotics</h1>
        <p className="hero__subtitle">
          Bridging Digital AI to Physical Humanoids - Learn to apply AI to control humanoid robots in simulation and real environments
        </p>
        <div className={styles.buttons}>
          <Link
            className="button button--secondary button--lg"
            to="/docs/intro/index">
            Start Learning - It's Free!
          </Link>
        </div>
      </div>
    </div>
  );
}

export default RoboticsHeader;