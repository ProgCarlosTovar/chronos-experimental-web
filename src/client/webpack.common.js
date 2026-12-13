const path = require('path');

module.exports = {
    entry: {
        bundle: './src/client/client.ts',
        chronos: './src/client/chronos/imageGallery.ts'
    },
    module: {
        rules: [
            {
                test: /chronos[\\/]index\.html$/,
                type: 'asset/resource',
                generator: { filename: 'index.html' }
            },
            {
                test: /\.tsx?$/,
                use: 'ts-loader',
                exclude: /node_modules/,
            },
            {
                test: /\.(png|jpe?g)$/i,
                type: 'asset/resource'
            },
            {
                test: /\.json/,
                type: 'asset/resource'
            }
        ],
    },
    resolve: {
        alias: {
            three: path.resolve('./node_modules/three')
        },
        extensions: ['.tsx', '.ts', '.js', '.json'],
    },
    output: {
        filename: '[name].js',
        path: path.resolve(__dirname, '../../dist/client'),
    }
};

// test: /\.json/,
