import { Component } from 'react';
import ReactMapGL, { FlyToInterpolator, Marker, Layer, Source } from 'react-map-gl';
import { geolocated } from '../../lib/geolocated';
import dynamic from 'next/dynamic';
const Lottie = dynamic(() => import('../Animation'), { ssr: false });
import * as locationdot from '../../db/locationdot.json'
import ErrorScreen from '../../errors/ErrorScreen';
import MapOverlay from './MapOverlay';
import { RefreshTime } from '../../constants';
import * as mapAreaSource from '../../db/map.geojson';
import * as turf from '@turf/turf';
import mapboxgl from 'react-map-gl';
import { Avatar } from 'rsuite';
import firebase from "firebase/compat/app";
import { db } from "../../firebase";
import { db as dbSnapshot } from "../../firebase/firebase";
import ObjectiveMarker from '../Create/objective-marker';
import openStreetMapStyle from '../../lib/openStreetMapStyle';

const locationdotOptions = {
	loop: true,
	autoplay: true,
	animationData: locationdot.default,
	rendererSettings: {
		preserveAspectRatio: 'xMidYMid slice'
	}
};

var objectiveArray = [];

const objectiveLayer = {
	id: 'objectives',
	type: 'circle',
	source: mapAreaSource,
	paint: {
		'circle-color': '#0000ff',
		'circle-opacity': 0,
		'circle-radius': 15,
	}
}

const mapAreaLayer = {
	id: 'map-area',
	type: 'fill',
	source: mapAreaSource,
	paint: {
		'fill-color': '#ff0000',
		'fill-opacity': 0.2,
		'fill-outline-color': '#ff0000'
	}
}

let positionId, target, options;

class Map extends Component {
	state = {
		viewport: {
			width: '100vw',
			height: '100vh',
			zoom: 16,
			latitude: 41.7084025,
			longitude: -93.6091826
		},
		latitude: 0,
		longitude: 0,
		OBJECTIVES: []
	};

	getValues = () => {
		let geojson = {
			type: 'FeatureCollection',
			features: [
				{
					type: 'Feature',
					properties: {},
					geometry: {
						type: 'Polygon',
						coordinates: [
							[
								[0, 0],
								[1, 1]
							]
						]
					}
				}
			]
		};
		if (this.props.gameValues != null) {
			if (this.props.gameValues.shape != null) {
				let shape = [];
				for (var i = 0; i < this.props.gameValues.shape.length; i++) {
					shape.push(new Array(this.props.gameValues.shape[i].longitude, this.props.gameValues.shape[i].latitude));
				}
				geojson.features[0].geometry.coordinates.push(shape);
			}
		}
		return geojson;
	};

	getPoints = () => {
		let geojson = {
			type: 'FeatureCollection',
			features: [
				{
					type: 'Feature',
					properties: {},
					geometry: {
						type: 'Point',
						coordinates: [0, 0]
					}
				}
			]
		};
		if (this.props.objectives != null) {
			for (var i = 0; i < this.props.objectives.length; i++) {
				let point = {
					type: 'Feature',
					properties: {},
					geometry: {
						type: 'Point',
						coordinates: [this.props.objectives[i].position.longitude, this.props.objectives[i].position.latitude]
					}
				};
				geojson.features.push(point);
			}
		}
		return geojson;
	}


	// updatePlayerGeoPoint = () => {
	// 	if (this.props.coords.latitude != null && this.props.coords.longitude != null) {
	// 		db.doUpdatePlayerPosition(this.props.currentGame, this.props.userId, new firebase.firestore.GeoPoint(
	// 			this.props.coords.latitude,
	// 			this.props.coords.longitude)
	// 		);
	// 		//console.log(this.props.coords.latitude,this.props.coords.longitude)
	// 	}
	// }


	getTeammates = () => {
		dbSnapshot.collection('games').doc(this.props.currentGame).collection('players').onSnapshot(function (querySnapshot) {
			querySnapshot.forEach(function (doc) {
				// //console.log(doc.id, " => ", doc.data());
				// if (doc.id == "GBrTl2wHqNXsmRWC112x4SuleoA2") {
				// 	latitude1 = doc.data().position.latitude;
				// 	longitude1 = doc.data().position.longitude;
				// 	//console.log(latitude1, longitude1);
				// }
				// if (doc.id == "jdsSFvXOOzOovxhLarHSm70syKo2") {
				// 	latitude2 = doc.data().position.latitude;
				// 	longitude2 = doc.data().position.longitude;
				// 	//console.log(latitude2, longitude2);
				// }
				// if (doc.id == "nIU0RYydGfc0BPO6NymYqaPxyBy2") {
				// 	latitude3 = doc.data().position.latitude;
				// 	longitude3 = doc.data().position.longitude;
				// 	//console.log(latitude3, longitude3);
				// }
			})
			//return querySnapshot;
		});
	}

	checkObjectives = () => {
		for (var i = 0; i < this.props.objectives.length; i++) {
			var center = [this.props.objectives[i].position.longitude, this.props.objectives[i].position.latitude];
			var circle = turf.circle(center, 0.014);
			var point = turf.point([this.props.coords.longitude, this.props.coords.latitude]);
			console.log(turf.booleanPointInPolygon(point, circle));
			if (turf.booleanPointInPolygon(point, circle)) {
				console.log();
			}
		}
	};

	_renderCityMarker = (objective, index) => {
		return (
			<Marker key={`marker-${index}`} longitude={objective.longitude} latitude={objective.latitude} draggable={true} onDragEnd={event => this.updateObjectiveLocation(index, event.lngLat)}>
				<ObjectiveMarker size={15} color={"#00ff00"} />
			</Marker>
		);
	};

	populateStateObjective = () => {
		for (var i = 0; i < this.props.objectives.length; i++) {
			let objectiveArray = [...this.state.OBJECTIVES];
			let marker = { "latitude": this.props.objectives[i].position.latitude, "longitude": this.props.objectives[i].position.longitude };
			objectiveArray.push(marker);
			this.state.OBJECTIVES = objectiveArray;
			this.setState({ dummy: this.state.dummy++ });
		}
	};

	success(pos) {
		// console.log(pos.coords.latitude);
		// console.log(pos.coords.longitude);
		this.setState({ latitude: pos.coords.latitude });
		this.setState({ longitude: pos.coords.longitude });
	};

	error(err) {
		console.warn('ERROR(' + err.code + '): ' + err.message);
	};

	options = {
		enableHighAccuracy: true,
		timeout: 100,
		maximumAge: 0
	};

	positionId = navigator.geolocation.watchPosition(this.success.bind(this), this.error, options);

	// _locateUser() {
	// 	navigator.geolocation.getCurrentPosition(position => {
	// 		// this.updateViewport({
	// 		// 	longitude: position.coords.longitude,
	// 		// 	latitude: position.coords.latitude
	// 		// });
	// 		console.log(position);
	// 	});
	// }

	componentDidMount() {
		this.getTeammates();
		this.populateStateObjective();

	}

	componentDidUpdate() {
		if (this.props.objectives.length != this.state.OBJECTIVES.length) {
			this.populateStateObjective();
		}
	}

	render() {
		return (
			<React.Fragment>
				<ReactMapGL
					mapStyle={openStreetMapStyle}
					{...this.state.viewport}
					// latitude={this.state.latitude}
					// longitude={this.state.longitude}
					// transitionDuration={1}
					// transitionInterpolator={new FlyToInterpolator()}
					onViewportChange={(viewport) => this.setState({ viewport })}
				>
					{this.state.OBJECTIVES.map(this._renderCityMarker)}
					{/* {this.updatePlayerGeoPoint()} */}
					{/* <button onClick={() => this.checkObjectives()}>push marker</button> */}
					<Source type="geojson" data={this.getValues()}>
						<Layer {...mapAreaLayer} />
					</Source>
					<Source type="geojson" data={this.getPoints()}>
						<Layer {...objectiveLayer} />
					</Source>
					<Marker latitude={this.state.latitude} longitude={this.state.longitude}>
						<div className="locationContainer">
							<Lottie
								height={60}
								width={60}
								options={locationdotOptions}
								isClickToPauseDisabled={true}
							/>
						</div>
					</Marker>
					{/* <GeolocateControl
						positionOptions={{ enableHighAccuracy: true }}
						trackUserLocation={true}
						fitBoundsOptions={16}
					/> */}
				</ReactMapGL>
				<style jsx>{`
					:global(body) {
						margin: 0;
					}
					.avatarContainer {
						z-index: 10;
						position: absolute;
						margin-left: -14px;
						margin-top: -16.5px;
					}
					.locationContainer {
						z-index: 9;
						margin-left: -30px;
						margin-top: -30px;
					}
				`}</style>
			</React.Fragment>
		);
	}
}

export default Map
