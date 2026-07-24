export default {
    yearStart: 2005,

    // Physical length of the year digit path in areas.glb
    trackLength: 17,

    get yearEnd()
    {
        return new Date().getFullYear()
    },

    get yearSpan()
    {
        return this.yearEnd - this.yearStart
    },

    // Maps GLB texture keys (career/*.png) to floating stone labels
    labels: {
        careerHetic: {
            line1: '2005',
            line2: 'BORN',
            width: 316,
        },
        careerUzik: {
            hidden: true,
        },
        careerImmersiveGarden: {
            line1: 'ROSE',
            line2: 'GARDENING',
            width: 280,
        },
        careerOnlineTeacher: {
            line1: 'UNIVERSITY',
            line2: 'SINCE 2024',
            width: 360,
        },
        careerFreelancer: {
            line1: 'FREELANCER',
            line2: 'DEV · ML',
            width: 320,
        },
        careerIRLTeacher: {
            line1: 'WATCHING',
            line2: 'ROSE',
            width: 300,
        },
    },
}
